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

        // Update shipping info if provided
        if (!string.IsNullOrEmpty(dto.ShippingAddress)) order.ShippingAddress = dto.ShippingAddress;
        if (!string.IsNullOrEmpty(dto.BillingAddress))  order.BillingAddress  = dto.BillingAddress;
        if (!string.IsNullOrEmpty(dto.ShippingMethod))  order.ShippingMethod  = dto.ShippingMethod;
        order.Status = "paid";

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

        // Sync local CRM record
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.UserId == GetUserId());
        if (customer == null)
        {
            customer = new CrmCustomer
            {
                UserId = GetUserId(),
                Segment = "general",
                Status = "active",
                LifetimeValue = order.Total
            };
            _db.Customers.Add(customer);
        }
        else
        {
            customer.LifetimeValue += order.Total;
            if (customer.LifetimeValue > 1000) customer.Segment = "vip";
        }

        await _db.SaveChangesAsync();

        return Ok(new { payment, order });
    }
}

public record PaymentIntentDto(int OrderId, decimal Amount);
public record ConfirmPaymentDto(string PaymentIntentId, string? ShippingAddress, string? BillingAddress, string? ShippingMethod);
