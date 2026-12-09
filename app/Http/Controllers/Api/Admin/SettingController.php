<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json(['settings' => SiteSetting::all_()]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'siteName' => ['sometimes', 'string', 'max:60'],
            'supportEmail' => ['sometimes', 'email', 'max:120'],
            'supportPhone' => ['sometimes', 'string', 'max:40'],
            'currency' => ['sometimes', 'string', 'in:USD,EUR,GBP,BDT,CAD'],
            'platformFeePercent' => ['sometimes', 'numeric', 'min:0', 'max:50'],
            'payoutMinimum' => ['sometimes', 'numeric', 'min:0', 'max:100000'],
            'bookingAutoApprove' => ['sometimes', 'boolean'],
            'maintenanceMode' => ['sometimes', 'boolean'],
            'announcement' => ['sometimes', 'string', 'max:300'],
            'seoTitle' => ['sometimes', 'string', 'max:160'],
            'seoDescription' => ['sometimes', 'string', 'max:320'],
            'socialTwitter' => ['sometimes', 'string', 'max:120'],
            'socialInstagram' => ['sometimes', 'string', 'max:120'],
        ]);

        foreach ($data as $key => $value) {
            SiteSetting::put($key, $value);
        }

        return response()->json(['settings' => SiteSetting::all_()]);
    }
}
