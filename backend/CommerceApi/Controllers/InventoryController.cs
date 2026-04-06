using CommerceApi.Data;
using CommerceApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CommerceApi.Controllers;

[ApiController]
[Route("api/inventory")]
[Authorize(Roles = "store_manager,developer")]
public class InventoryController : ControllerBase
{
    private readonly AppDbContext _db;
    public InventoryController(AppDbContext db) => _db = db;

    // GET /api/inventory — all products with stock levels
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var inventory = await _db.Products
            .Select(p => new { p.Id, p.Name, p.Sku, p.Stock, p.Price })
            .OrderBy(p => p.Name)
            .ToListAsync();
        return Ok(inventory);
    }

    // PATCH /api/inventory/:productId — update stock
    [HttpPatch("{productId:int}")]
    public async Task<IActionResult> UpdateStock(int productId, [FromBody] StockUpdateDto dto)
    {
        var product = await _db.Products.FindAsync(productId);
        if (product is null) return NotFound();
        product.Stock = dto.Stock;
        await _db.SaveChangesAsync();
        return Ok(new { product.Id, product.Name, product.Sku, product.Stock });
    }
}

public record StockUpdateDto(int Stock);
