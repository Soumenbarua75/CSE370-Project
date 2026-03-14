<?php require_once __DIR__ . '/config.php'; ?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>The Student Market - Admin</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.min.css">
  <style>
    body { max-width: 1200px; margin: auto; }
    .grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
    table { width: 100%; }
    .muted { color: #667; font-size: 0.9em; }
  </style>
</head>
<body>
<nav>
  <ul>
    <li><strong>The Student Market - Admin</strong></li>
  </ul>
  <ul>
    <li><a href="index.php">Dashboard</a></li>
    <li><a href="items.php">Items</a></li>
    <li><a href="students.php">Students</a></li>
    <li><a href="orders.php">Orders</a></li>
  </ul>
</nav>
<main>
