using CommerceApi.Data;
using CommerceApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace CommerceApi.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    public OrdersController(AppDbContext db) => _db = db;

    private int GetUserId() => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
    private string GetUserRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? "customer";

    // GET /api/orders — customer sees own, manager sees all
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var role = GetUserRole();
        var query = _db.Orders.Include(o => o.Items).ThenInclude(i => i.Product).AsQueryable();
        if (role == "customer")
            query = query.Where(o => o.UserId == GetUserId());
        return Ok(await query.OrderByDescending(o => o.PlacedAt).ToListAsync());
    }

    // GET /api/orders/:id
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var role = GetUserRole();
        var order = await _db.Orders.Include(o => o.Items).ThenInclude(i => i.Product)
                                    .FirstOrDefaultAsync(o => o.Id == id);
        if (order is null) return NotFound();
        if (role == "customer" && order.UserId != GetUserId()) return Forbid();
        return Ok(order);
    }

    // POST /api/orders — create order from cart
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateOrderDto? dto = null)
    {
        var userId = GetUserId();
        var cart = await _db.Carts.Include(c => c.Items).ThenInclude(i => i.Product)
                                  .FirstOrDefaultAsync(c => c.UserId == userId);
        if (cart is null || !cart.Items.Any())
            return BadRequest(new { error = "Cart is empty" });

        var calculatedTotal = cart.Items.Sum(i => i.Quantity * (i.Product?.Price ?? 0));
        var finalTotal = dto?.Total > 0 ? dto.Total : calculatedTotal;

        var order = new Order
        {
            UserId   = userId,
            Total    = finalTotal,
            Status   = "pending",
            PlacedAt = DateTime.UtcNow,
        };
        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        var items = cart.Items.Select(i => new OrderItem
        {
            OrderId   = order.Id,
            ProductId = i.ProductId,
            Quantity  = i.Quantity,
            UnitPrice = i.Product?.Price ?? 0,
        }).ToList();
        _db.OrderItems.AddRange(items);

        // Deduct stock
        foreach (var item in cart.Items)
        {
            var product = await _db.Products.FindAsync(item.ProductId);
            if (product is not null)
                product.Stock = Math.Max(0, product.Stock - item.Quantity);
        }

        // Clear cart
        _db.CartItems.RemoveRange(cart.Items);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, order);
    }

    // PATCH /api/orders/:id/status — store_manager
    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = "store_manager,developer")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] StatusDto dto)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order is null) return NotFound();
        order.Status = dto.Status;
        await _db.SaveChangesAsync();
        return Ok(order);
    }

    // PATCH /api/orders/:id/tracking
    [HttpPatch("{id:int}/tracking")]
    [Authorize(Roles = "store_manager,developer")]
    public async Task<IActionResult> UpdateTracking(int id, [FromBody] TrackingDto dto)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order is null) return NotFound();

        order.TrackingNumber = dto.TrackingNumber;
        await _db.SaveChangesAsync();
        return Ok(order);
    }
}

public record StatusDto(string Status);
public record TrackingDto(string TrackingNumber);
public record CreateOrderDto(decimal Total);
