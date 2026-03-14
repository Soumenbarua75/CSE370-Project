<?php require_once __DIR__.'/_header.php';
$conn = db();

function countOf($conn, $table) {
  $q = $conn->query("SELECT COUNT(*) AS c FROM $table");
  return $q ? (int)$q->fetch_assoc()['c'] : 0;
}

$students = countOf($conn, 'students');
$items    = countOf($conn, 'items');
$orders   = countOf($conn, 'orders');

$latest = $conn->query("SELECT o.order_id, o.order_status, o.total_amount, o.order_date, CONCAT(s.first_name,' ',s.last_name) AS buyer
                        FROM orders o JOIN students s ON s.student_id=o.student_id
                        ORDER BY o.order_date DESC LIMIT 10");
?>

<h2>Dashboard</h2>
<div class="grid">
  <article><hgroup><h3>Students</h3><p class="muted"><?php echo $students; ?></p></hgroup></article>
  <article><hgroup><h3>Items</h3><p class="muted"><?php echo $items; ?></p></hgroup></article>
  <article><hgroup><h3>Orders</h3><p class="muted"><?php echo $orders; ?></p></hgroup></article>
  <article><hgroup><h3>Revenue (৳)</h3><p class="muted">
    <?php $r=$conn->query("SELECT IFNULL(SUM(total_amount),0) AS sum FROM orders WHERE payment_status='Paid'"); echo number_format((float)($r?$r->fetch_assoc()['sum']:0),2); ?>
  </p></hgroup></article>
  
</div>

<h3 style="margin-top:2rem;">Latest Orders</h3>
<table>
  <thead><tr><th>ID</th><th>Buyer</th><th>Status</th><th>Total (৳)</th><th>Date</th></tr></thead>
  <tbody>
  <?php if($latest) while($row=$latest->fetch_assoc()): ?>
    <tr>
      <td><?php echo h($row['order_id']); ?></td>
      <td><?php echo h($row['buyer']); ?></td>
      <td><?php echo h($row['order_status']); ?></td>
      <td><?php echo h($row['total_amount']); ?></td>
      <td><?php echo h($row['order_date']); ?></td>
    </tr>
  <?php endwhile; ?>
  </tbody>
</table>

<?php require_once __DIR__.'/_footer.php';
