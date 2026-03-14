<?php require_once __DIR__.'/_header.php';
$conn = db();

if (isset($_POST['delete']) && ctype_digit($_POST['delete'])) {
  $id = (int)$_POST['delete'];
  $stmt = $conn->prepare('DELETE FROM items WHERE item_id=?');
  $stmt->bind_param('i', $id);
  $stmt->execute();
}

$rs = $conn->query("SELECT i.item_id, i.name, i.price, i.quantity_available, i.is_available,
                           CONCAT(s.first_name,' ',s.last_name) as seller
                    FROM items i JOIN students s ON s.student_id=i.seller_id
                    ORDER BY i.item_id DESC");
?>

<h2>Items</h2>
<table>
  <thead><tr><th>ID</th><th>Name</th><th>Seller</th><th>Price (৳)</th><th>Qty</th><th>Available</th><th>Actions</th></tr></thead>
  <tbody>
  <?php if($rs) while($row=$rs->fetch_assoc()): ?>
    <tr>
      <td><?php echo h($row['item_id']); ?></td>
      <td><?php echo h($row['name']); ?></td>
      <td><?php echo h($row['seller']); ?></td>
      <td><?php echo h($row['price']); ?></td>
      <td><?php echo h($row['quantity_available']); ?></td>
      <td><?php echo h($row['is_available']); ?></td>
      <td>
        <form method="post" onsubmit="return confirm('Delete this item?');" style="display:inline-block;">
          <input type="hidden" name="delete" value="<?php echo h($row['item_id']); ?>" />
          <button type="submit">Delete</button>
        </form>
      </td>
    </tr>
  <?php endwhile; ?>
  </tbody>
</table>

<?php require_once __DIR__.'/_footer.php';
