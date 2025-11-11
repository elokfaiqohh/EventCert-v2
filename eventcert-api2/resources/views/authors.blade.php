<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daftar Penulis</title>
</head>

<body>
    <h1>Daftar Author</h1>
    @foreach ($authors as $author)
    <ul>
        <li><b>Nama:</b> {{ $author['name'] }}</li>
        <li><b>Bio:</b> {{ $author['biography'] }}</li>
    </ul>
    @endforeach
</body>

</html>