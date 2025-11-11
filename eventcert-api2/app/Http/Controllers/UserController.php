<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class UserController extends Controller
{
    // Read all users
    public function index() {
        $users = User::all();

        if ($users->isEmpty()) {
            return response()->json([
                "success" => true,
                "message"  => "Resource data not found!"
            ], 200);
        }

        return response()->json([
            "success" => true,
            "message" => "Get all resources",
            "data" => $users
        ], 200);
    }

    // Create new user
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100',
            'username' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()
            ], 422);
        }

        $users = User::create([
            'name' => $request->name,
            'username' => 'required|string|max:100',
            'email' => $request->email,
            'password' => $request->password,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'User added successfully!',
            'data' => $users
        ], 201);
    }

    // Show single user
    public function show(string $id)
    {
        $users = User::find($id);

        if (!$users) {
            return response()->json([
                'success' => false,
                'message' => 'User not found',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Get genre detail',
            'data' => $users
        ], 200);
    }

    // Update user
    public function update(Request $request, string $id)
    {
        $users = User::find($id);

        if (!$users) {
            return response()->json([
                'success' => false,
                'message' => 'User not found',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100',
            'username' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()
            ], 422);
        }

        $users->update([
            'name' => $request->name,
            'username' => $request->username,
            'email' => $request->email,
            'password' => $request->password,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'User updated successfully!',
            'data' => $users
        ], 200);
    }

    // Delete users
    public function destroy(string $id)
    {
        $users = User::find($id);

        if (!$users) {
            return response()->json([
                'success' => false,
                'message' => 'User not found',
            ], 404);
        }

        $users->delete();

        return response()->json([
            'success' => true,
            'message' => 'User deleted successfully!'
        ], 200);
    }
}
