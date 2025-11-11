<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Book Genres</title>
</head>

<body>
    <h1>Daftar Genre Buku</h1>
    @foreach ($genres as $genre)
    <ul>
        <li><b>Nama:</b> {{ $genre['name'] }}</li>
        <li><b>Deskripsi:</b> {{ $genre['description'] }}</li>
    </ul>
    @endforeach
</body>

</html>