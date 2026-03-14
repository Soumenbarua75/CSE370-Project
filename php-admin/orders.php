<?php require_once __DIR__.'/_header.php';
$conn = db();

$orders = $conn->query("SELECT o.order_id, o.order_status, o.payment_status, o.total_amount, o.order_date,
                               CONCAT(s.first_name,' ',s.last_name) AS buyer
                        FROM orders o JOIN students s ON s.student_id=o.student_id
                        ORDER BY o.order_date DESC");

function itemsFor($conn, $order_id) {
  $stmt = $conn->prepare("SELECT oi.quantity, oi.unit_price, oi.total_price, i.name
                           FROM order_items oi JOIN items i ON i.item_id=oi.item_id
                           WHERE oi.order_id=?");
  $stmt->bind_param('i', $order_id);
  $stmt->execute();
  return $stmt->get_result();
}
?>

<h2>Orders</h2>
<?php if($orders) while($o=$orders->fetch_assoc()): ?>
  <article>
    <header>
      <strong>Order #<?php echo h($o['order_id']); ?></strong>
      — Buyer: <?php echo h($o['buyer']); ?>
      — Status: <?php echo h($o['order_status']); ?> / <?php echo h($o['payment_status']); ?>
      — Total: ৳<?php echo h($o['total_amount']); ?>
      — Date: <?php echo h($o['order_date']); ?>
    </header>
    <table>
      <thead><tr><th>Item</th><th>Qty</th><th>Unit (৳)</th><th>Total (৳)</th></tr></thead>
      <tbody>
      <?php $it = itemsFor($conn, (int)$o['order_id']); if($it) while($r=$it->fetch_assoc()): ?>
        <tr>
          <td><?php echo h($r['name']); ?></td>
          <td><?php echo h($r['quantity']); ?></td>
          <td><?php echo h($r['unit_price']); ?></td>
          <td><?php echo h($r['total_price']); ?></td>
        </tr>
      <?php endwhile; ?>
      </tbody>
    </table>
  </article>
<?php endwhile; ?>

<?php require_once __DIR__.'/_footer.php';
