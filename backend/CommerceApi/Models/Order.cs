using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CommerceApi.Models;

[Table("orders")]
public class Order
{
    [Key] public int Id { get; set; }
    public int UserId { get; set; }
    [Column(TypeName = "decimal(10,2)")] public decimal Total { get; set; }
    [MaxLength(30)] public string Status { get; set; } = "pending";
    public DateTime PlacedAt { get; set; } = DateTime.UtcNow;

    [Column("shipping_address")] public string? ShippingAddress { get; set; }
    [Column("billing_address")] public string? BillingAddress { get; set; }
    [Column("shipping_method")] public string? ShippingMethod { get; set; }
    [Column("tracking_number")] public string? TrackingNumber { get; set; }
    [Column("estimated_delivery")] public DateTime? EstimatedDelivery { get; set; }

    public ICollection<OrderItem> Items { get; set; } = [];
}

[Table("order_items")]
public class OrderItem
{
    [Key] public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    [Column(TypeName = "decimal(10,2)")] public decimal UnitPrice { get; set; }

    public Product? Product { get; set; }
}
