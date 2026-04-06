using CommerceApi.Data;
using CommerceApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace CommerceApi.Controllers;

[ApiController]
[Route("api/crm")]
[Authorize(Roles = "store_manager,developer")]
public class CrmController : ControllerBase
{
    private readonly AppDbContext _db;
    public CrmController(AppDbContext db) => _db = db;

    private int GetUserId() => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    // GET /api/crm/customers?segment=vip&status=active&search=john&page=1
    [HttpGet("customers")]
    public async Task<IActionResult> GetCustomers(
        [FromQuery] string? segment,
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = _db.Customers
            .Include(c => c.Notes)
            .Include(c => c.Tags)
            .AsQueryable();

        if (!string.IsNullOrEmpty(segment)) query = query.Where(c => c.Segment == segment);
        if (!string.IsNullOrEmpty(status))  query = query.Where(c => c.Status  == status);

        var total   = await query.CountAsync();
        var items   = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return Ok(new { total, page, pageSize, data = items });
    }

    // GET /api/crm/customers/:id — full detail
    [HttpGet("customers/{id:int}")]
    public async Task<IActionResult> GetCustomer(int id)
    {
        var customer = await _db.Customers
            .Include(c => c.Notes)
            .Include(c => c.Tags)
            .FirstOrDefaultAsync(c => c.Id == id);
        if (customer is null) return NotFound();

        // Fetch their orders from the orders table
        var orders = await _db.Orders
            .Where(o => o.UserId == customer.UserId)
            .Include(o => o.Items)
            .OrderByDescending(o => o.PlacedAt)
            .ToListAsync();

        return Ok(new { customer, orders });
    }

    // PATCH /api/crm/customers/:id — update segment or status
    [HttpPatch("customers/{id:int}")]
    public async Task<IActionResult> UpdateCustomer(int id, [FromBody] UpdateCustomerDto dto)
    {
        var customer = await _db.Customers.FindAsync(id);
        if (customer is null) return NotFound();
        if (dto.Segment is not null) customer.Segment = dto.Segment;
        if (dto.Status  is not null) customer.Status  = dto.Status;
        await _db.SaveChangesAsync();
        return Ok(customer);
    }

    // POST /api/crm/customers/:id/notes
    [HttpPost("customers/{id:int}/notes")]
    public async Task<IActionResult> AddNote(int id, [FromBody] NoteDto dto)
    {
        var customer = await _db.Customers.FindAsync(id);
        if (customer is null) return NotFound();

        var note = new CrmNote
        {
            CustomerId = id,
            AdminId    = GetUserId(),
            Body       = dto.Body,
            CreatedAt  = DateTime.UtcNow,
        };
        _db.CrmNotes.Add(note);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetCustomer), new { id }, note);
    }

    // DELETE /api/crm/notes/:id
    [HttpDelete("notes/{noteId:int}")]
    public async Task<IActionResult> DeleteNote(int noteId)
    {
        var note = await _db.CrmNotes.FindAsync(noteId);
        if (note is null) return NotFound();
        _db.CrmNotes.Remove(note);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // POST /api/crm/customers/:id/tags/:tagId — attach tag
    [HttpPost("customers/{id:int}/tags/{tagId:int}")]
    public async Task<IActionResult> AttachTag(int id, int tagId)
    {
        var customer = await _db.Customers.Include(c => c.Tags).FirstOrDefaultAsync(c => c.Id == id);
        var tag      = await _db.CrmTags.FindAsync(tagId);
        if (customer is null || tag is null) return NotFound();
        if (!customer.Tags.Contains(tag)) customer.Tags.Add(tag);
        await _db.SaveChangesAsync();
        return Ok(customer.Tags);
    }

    // DELETE /api/crm/customers/:id/tags/:tagId — remove tag
    [HttpDelete("customers/{id:int}/tags/{tagId:int}")]
    public async Task<IActionResult> RemoveTag(int id, int tagId)
    {
        var customer = await _db.Customers.Include(c => c.Tags).FirstOrDefaultAsync(c => c.Id == id);
        if (customer is null) return NotFound();
        var tag = customer.Tags.FirstOrDefault(t => t.Id == tagId);
        if (tag is not null) customer.Tags.Remove(tag);
        await _db.SaveChangesAsync();
        return Ok(customer.Tags);
    }

    // GET /api/crm/tags
    [HttpGet("tags")]
    public async Task<IActionResult> GetTags() => Ok(await _db.CrmTags.ToListAsync());

    // POST /api/crm/tags
    [HttpPost("tags")]
    public async Task<IActionResult> CreateTag([FromBody] CrmTag tag)
    {
        _db.CrmTags.Add(tag);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetTags), tag);
    }

    // GET /api/crm/stats
    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var stats = await _db.Customers
            .GroupBy(c => c.Segment)
            .Select(g => new
            {
                Segment = g.Key,
                Count   = g.Count(),
                TotalLtv = g.Sum(c => c.LifetimeValue),
                AvgLtv   = g.Average(c => c.LifetimeValue),
            })
            .ToListAsync();

        var statusStats = await _db.Customers
            .GroupBy(c => c.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        return Ok(new { bySegment = stats, byStatus = statusStats });
    }
}

public record UpdateCustomerDto(string? Segment, string? Status);
public record NoteDto(string Body);
