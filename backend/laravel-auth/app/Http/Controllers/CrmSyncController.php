<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class CrmSyncController extends Controller
{
    /** POST /api/internal/order-completed — called by C# after payment */
    public function orderCompleted(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'user_id'     => 'required|integer',
            'order_total' => 'required|numeric',
        ]);

        // Find the CRM customer record through the user
        $user = User::find($data['user_id']);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found'], 404);
        }

        // Update lifetime value in the users table (or call C# CRM endpoint)
        // For simplicity we track it on the user; C# CRM has the full record
        $user->increment('lifetime_value', $data['order_total']);

        return response()->json([
            'status'  => 'success',
            'message' => 'CRM lifetime value updated',
        ]);
    }
}
