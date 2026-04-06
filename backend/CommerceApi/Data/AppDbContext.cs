using CommerceApi.Models;
using Microsoft.EntityFrameworkCore;

namespace CommerceApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Product>     Products    { get; set; }
    public DbSet<Order>       Orders      { get; set; }
    public DbSet<OrderItem>   OrderItems  { get; set; }
    public DbSet<Cart>        Carts       { get; set; }
    public DbSet<CartItem>    CartItems   { get; set; }
    public DbSet<Payment>     Payments    { get; set; }
    public DbSet<CrmCustomer> Customers   { get; set; }
    public DbSet<CrmNote>     CrmNotes    { get; set; }
    public DbSet<CrmTag>      CrmTags     { get; set; }
    public DbSet<CrmUser>     Users       { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Map to the exact table names we created in schema.sql
        modelBuilder.Entity<Product>().ToTable("products");
        modelBuilder.Entity<Order>().ToTable("orders");
        modelBuilder.Entity<OrderItem>().ToTable("order_items");
        modelBuilder.Entity<Cart>().ToTable("cart");
        modelBuilder.Entity<CartItem>().ToTable("cart_items");
        modelBuilder.Entity<Payment>().ToTable("payments");
        modelBuilder.Entity<CrmCustomer>().ToTable("customers");
        modelBuilder.Entity<CrmNote>().ToTable("crm_notes");
        modelBuilder.Entity<CrmTag>().ToTable("crm_tags");
        modelBuilder.Entity<CrmUser>().ToTable("users");

        // Composite PK for customer_tags (handled via CrmCustomer navigation)
        base.OnModelCreating(modelBuilder);
    }
}
