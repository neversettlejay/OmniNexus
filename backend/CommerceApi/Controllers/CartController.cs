using CommerceApi.Data;
using CommerceApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace CommerceApi.Controllers;

[ApiController]
[Route("api/cart")]
[Authorize]
public class CartController : ControllerBase
{
    private readonly AppDbContext _db;
    public CartController(AppDbContext db) => _db = db;

    private int GetUserId() => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    private async Task<Cart> GetOrCreateCart(int userId)
    {
        var cart = await _db.Carts.Include(c => c.Items).ThenInclude(i => i.Product)
                                   .FirstOrDefaultAsync(c => c.UserId == userId);
        if (cart is null)
        {
            cart = new Cart { UserId = userId };
            _db.Carts.Add(cart);
            await _db.SaveChangesAsync();
        }
        return cart;
    }

    // GET /api/cart
    [HttpGet]
    public async Task<IActionResult> GetCart()
    {
        var cart = await GetOrCreateCart(GetUserId());
        return Ok(cart);
    }

    // POST /api/cart/items
    [HttpPost("items")]
    public async Task<IActionResult> AddItem([FromBody] AddItemDto dto)
    {
        var product = await _db.Products.FindAsync(dto.ProductId);
        if (product is null) return NotFound(new { error = "Product not found" });
        if (product.Stock < dto.Quantity) return BadRequest(new { error = "Insufficient stock" });

        var cart = await GetOrCreateCart(GetUserId());
        var existing = cart.Items.FirstOrDefault(i => i.ProductId == dto.ProductId);
        if (existing is not null)
            existing.Quantity += dto.Quantity;
        else
            _db.CartItems.Add(new CartItem { CartId = cart.Id, ProductId = dto.ProductId, Quantity = dto.Quantity });

        cart.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return Ok(await GetOrCreateCart(GetUserId()));
    }

    // PATCH /api/cart/items/:id
    [HttpPatch("items/{itemId:int}")]
    public async Task<IActionResult> UpdateItem(int itemId, [FromBody] UpdateItemDto dto)
    {
        var item = await _db.CartItems.FindAsync(itemId);
        if (item is null) return NotFound();
        if (dto.Quantity <= 0)
        {
            _db.CartItems.Remove(item);
        }
        else
        {
            item.Quantity = dto.Quantity;
        }
        await _db.SaveChangesAsync();
        return Ok(await GetOrCreateCart(GetUserId()));
    }

    // DELETE /api/cart/items/:id
    [HttpDelete("items/{itemId:int}")]
    public async Task<IActionResult> RemoveItem(int itemId)
    {
        var item = await _db.CartItems.FindAsync(itemId);
        if (item is null) return NotFound();
        _db.CartItems.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE /api/cart — clear entire cart
    [HttpDelete]
    public async Task<IActionResult> ClearCart()
    {
        var cart = await _db.Carts.Include(c => c.Items).FirstOrDefaultAsync(c => c.UserId == GetUserId());
        if (cart is not null)
        {
            _db.CartItems.RemoveRange(cart.Items);
            await _db.SaveChangesAsync();
        }
        return NoContent();
    }
}

public record AddItemDto(int ProductId, int Quantity);
public record UpdateItemDto(int Quantity);
