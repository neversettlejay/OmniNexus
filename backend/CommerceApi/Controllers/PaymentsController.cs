using CommerceApi.Data;
using CommerceApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stripe;
using System.Security.Claims;

namespace CommerceApi.Controllers;

[ApiController]
[Route("api/payments")]
[Authorize]
public class PaymentsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpClientFactory;

    public PaymentsController(AppDbContext db, IConfiguration config, IHttpClientFactory httpClientFactory)
    {
        _db = db;
        _config = config;
        _httpClientFactory = httpClientFactory;
    }

    private int GetUserId() => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    // POST /api/payments/intent — creates a Stripe PaymentIntent
    [HttpPost("intent")]
    public async Task<IActionResult> CreateIntent([FromBody] PaymentIntentDto dto)
    {
        var options = new PaymentIntentCreateOptions
        {
            Amount   = (long)(dto.Amount * 100), // cents
            Currency = "usd",
            Metadata = new Dictionary<string, string>
            {
                ["user_id"] = GetUserId().ToString(),
                ["order_id"] = dto.OrderId.ToString()
            }
        };
        var service = new PaymentIntentService();
        var intent  = await service.CreateAsync(options);

        return Ok(new { clientSecret = intent.ClientSecret, intentId = intent.Id });
    }

    // POST /api/payments/confirm — confirm payment and create payment record
    [HttpPost("confirm")]
    public async Task<IActionResult> Confirm([FromBody] ConfirmPaymentDto dto)
    {
        // Retrieve the PaymentIntent from Stripe to verify
        var service = new PaymentIntentService();
        PaymentIntent intent;
        try
        {
            intent = await service.GetAsync(dto.PaymentIntentId);
        }
        catch
        {
            return BadRequest(new { error = "Invalid payment intent ID" });
        }

        if (intent.Status != "succeeded")
            return BadRequest(new { error = $"Payment not succeeded — status: {intent.Status}" });

        var orderId = int.Parse(intent.Metadata["order_id"]);
        var order   = await _db.Orders.FindAsync(orderId);
        if (order is null) return NotFound(new { error = "Order not found" });

        // Record payment
        var payment = new Payment
        {
            OrderId  = orderId,
            StripeId = intent.Id,
            Status   = "paid",
            Amount   = order.Total,
            PaidAt   = DateTime.UtcNow,
        };
        _db.Payments.Add(payment);
        order.Status = "paid";
        await _db.SaveChangesAsync();

        // Notify Laravel to update CRM lifetime_value
        try
        {
            var http = _httpClientFactory.CreateClient("Laravel");
            await http.PostAsJsonAsync("/api/internal/order-completed", new
            {
                user_id     = GetUserId(),
                order_total = order.Total
            });
        }
        catch
        {
            // Log but don't fail — CRM sync is non-critical for the payment response
        }

        return Ok(new { payment, order });
    }
}

public record PaymentIntentDto(int OrderId, decimal Amount);
public record ConfirmPaymentDto(string PaymentIntentId);
