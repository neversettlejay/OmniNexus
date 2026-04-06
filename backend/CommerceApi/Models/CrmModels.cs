using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CommerceApi.Models;

[Table("customers")]
public class CrmCustomer
{
    [Key] public int Id { get; set; }
    public int UserId { get; set; }
    [MaxLength(50)] public string Segment { get; set; } = "general";
    [MaxLength(20)] public string Status { get; set; } = "active";
    [Column(TypeName = "decimal(10,2)")] public decimal LifetimeValue { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<CrmNote> Notes { get; set; } = [];
    public ICollection<CrmTag> Tags { get; set; } = [];

    [NotMapped]
    public CrmUser? User { get; set; }
}

[Table("users")]
public class CrmUser
{
    [Key] public long Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
}

[Table("crm_notes")]
public class CrmNote
{
    [Key] public int Id { get; set; }
    public int CustomerId { get; set; }
    public int AdminId { get; set; }
    [Required] public string Body { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[Table("crm_tags")]
public class CrmTag
{
    [Key] public int Id { get; set; }
    [Required, MaxLength(50)] public string Name { get; set; } = "";
    [MaxLength(7)] public string Color { get; set; } = "#6366f1";

    public ICollection<CrmCustomer> Customers { get; set; } = [];
}
