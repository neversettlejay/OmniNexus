using CommerceApi.Data;
using CommerceApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CommerceApi.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db) => _db = db;

    // GET /api/products — public
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] bool featured = false)
    {
        var query = _db.Products.AsQueryable();
        if (!string.IsNullOrEmpty(search))
            query = query.Where(p => p.Name.Contains(search) || p.Sku.Contains(search));
        return Ok(await query.OrderBy(p => p.Name).ToListAsync());
    }

    // GET /api/products/:id — public
    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(int id)
    {
        var product = await _db.Products.FindAsync(id);
        return product is null ? NotFound() : Ok(product);
    }

    // POST /api/products — store_manager, developer
    [HttpPost]
    [Authorize(Roles = "store_manager,developer")]
    public async Task<IActionResult> Create([FromBody] Product product)
    {
        product.CreatedAt = DateTime.UtcNow;
        _db.Products.Add(product);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = product.Id }, product);
    }

    // PUT /api/products/:id — store_manager, developer
    [HttpPut("{id:int}")]
    [Authorize(Roles = "store_manager,developer")]
    public async Task<IActionResult> Update(int id, [FromBody] Product updated)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null) return NotFound();

        product.Name        = updated.Name;
        product.Price       = updated.Price;
        product.Stock       = updated.Stock;
        product.Sku         = updated.Sku;
        product.Description = updated.Description;
        product.ImageUrl    = updated.ImageUrl;
        product.DrupalNodeId = updated.DrupalNodeId;

        await _db.SaveChangesAsync();
        return Ok(product);
    }

    // DELETE /api/products/:id — developer only
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "developer")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null) return NotFound();
        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
