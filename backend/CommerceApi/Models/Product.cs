using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CommerceApi.Models;

[Table("products")]
public class Product
{
    [Key] public int Id { get; set; }
    [Required, MaxLength(200)] public string Name { get; set; } = "";
    [Column(TypeName = "decimal(10,2)")] public decimal Price { get; set; }
    public int Stock { get; set; } = 0;
    [Required, MaxLength(100)] public string Sku { get; set; } = "";
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public string? DrupalNodeId { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
