<?php require_once __DIR__.'/_header.php';
$conn = db();
$rs = $conn->query("SELECT student_id, student_number, email, CONCAT(first_name,' ',last_name) AS name, is_active, created_at FROM students ORDER BY student_id DESC");
?>
<h2>Students</h2>
<table>
  <thead><tr><th>ID</th><th>Student #</th><th>Name</th><th>Email</th><th>Active</th><th>Created</th></tr></thead>
  <tbody>
  <?php if($rs) while($row=$rs->fetch_assoc()): ?>
    <tr>
      <td><?php echo h($row['student_id']); ?></td>
      <td><?php echo h($row['student_number']); ?></td>
      <td><?php echo h($row['name']); ?></td>
      <td><?php echo h($row['email']); ?></td>
      <td><?php echo h($row['is_active']); ?></td>
      <td><?php echo h($row['created_at']); ?></td>
    </tr>
  <?php endwhile; ?>
  </tbody>
</table>
<?php require_once __DIR__.'/_footer.php';
