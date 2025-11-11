<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Selamat Datang</title>
</head>

<body>
    <h1>Hello World</h1>
    <p>Selamat Datang di toko BookSales!</p>

    @foreach ($books as $item)
    <ul>
        <li><b>Judul:</b> {{ $item['title'] }}</li>
        <li><b>Deskripsi:</b> {{ $item['description'] }}</li>
        <li><b>Harga:</b> {{ $item['price'] }}</li>
        <li><b>Stok:</b> {{ $item['stock'] }}</li>
    </ul>
    @endforeach
</body>

</html>