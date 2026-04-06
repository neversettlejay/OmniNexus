<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tymon\JWTAuth\Facades\JWTAuth;

class AuthController extends Controller
{
    private function respondWithToken(string $token, User $user): \Illuminate\Http\JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data'   => [
                'access_token' => $token,
                'token_type'   => 'bearer',
                'expires_in'   => config('jwt.ttl') * 60,
                'user'         => [
                    'id'    => $user->id,
                    'name'  => $user->name,
                    'email' => $user->email,
                    'role'  => $user->role,
                ],
            ],
        ]);
    }

    /** POST /api/auth/register */
    public function register(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'name'                  => 'required|string|max:255',
            'email'                 => 'required|email|unique:users,email',
            'password'              => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name'     => $data['name'],
            'email'    => $data['email'],
            'password' => Hash::make($data['password']),
            'role'     => 'customer',
        ]);

        // Sync new customer to CRM (non-blocking)
        try {
            Http::withHeaders(['X-Internal-Secret' => config('app.internal_secret')])
                ->post(config('app.csharp_url') . '/api/crm/customers', [
                    'userId'        => $user->id,
                    'segment'       => 'general',
                    'status'        => 'active',
                    'lifetimeValue' => 0,
                ]);
        } catch (\Throwable) { /* non-critical */ }

        $token = JWTAuth::fromUser($user);
        return $this->respondWithToken($token, $user);
    }

    /** POST /api/auth/login */
    public function login(Request $request): \Illuminate\Http\JsonResponse
    {
        $credentials = $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        if (!$token = auth('api')->attempt($credentials)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Invalid credentials',
            ], 401);
        }

        return $this->respondWithToken($token, auth('api')->user());
    }

    /** GET /api/auth/me */
    public function me(): \Illuminate\Http\JsonResponse
    {
        $user = auth('api')->user();
        return response()->json(['status' => 'success', 'data' => $user]);
    }

    /** POST /api/auth/logout */
    public function logout(): \Illuminate\Http\JsonResponse
    {
        auth('api')->logout();
        return response()->json(['status' => 'success', 'message' => 'Logged out']);
    }

    /** POST /api/auth/refresh */
    public function refresh(): \Illuminate\Http\JsonResponse
    {
        $token = auth('api')->refresh();
        return $this->respondWithToken($token, auth('api')->user());
    }
}
