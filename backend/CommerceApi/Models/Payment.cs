using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CommerceApi.Models;

[Table("payments")]
public class Payment
{
    [Key] public int Id { get; set; }
    public int OrderId { get; set; }
    [Required, MaxLength(200)] public string StripeId { get; set; } = "";
    [Required, MaxLength(30)] public string Status { get; set; } = "";
    [Column(TypeName = "decimal(10,2)")] public decimal Amount { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
}
