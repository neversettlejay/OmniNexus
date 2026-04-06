<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CrmSyncController extends Controller
{
    /**
     * Internal webhook called by C# after a confirmed Stripe payment.
     * POST /api/internal/order-completed
     *
     * Protected by X-Internal-Secret header — not a JWT route.
     */
    public function orderCompleted(Request $request)
    {
        // Validate body
        $data = $request->validate([
            'user_id'     => 'required|integer',
            'order_total' => 'required|numeric|min:0',
        ]);

        // Increment CRM lifetime_value
        $updated = DB::table('customers')
            ->where('user_id', $data['user_id'])
            ->increment('lifetime_value', $data['order_total']);

        if ($updated === 0) {
            // CRM record might not exist — create it
            DB::table('customers')->insert([
                'user_id'        => $data['user_id'],
                'segment'        => 'general',
                'status'         => 'active',
                'lifetime_value' => $data['order_total'],
                'created_at'     => now(),
            ]);
        }

        // Auto-promote to VIP if lifetime_value >= 1000
        DB::statement("
            UPDATE customers
            SET segment = 'vip'
            WHERE user_id = ?
              AND lifetime_value >= 1000
              AND segment != 'vip'
        ", [$data['user_id']]);

        return response()->json([
            'status'  => 'success',
            'message' => 'CRM lifetime value updated',
            'data'    => ['ok' => true],
        ]);
    }
}
