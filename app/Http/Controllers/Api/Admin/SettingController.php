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
            'stripeEnabled' => ['sometimes', 'boolean'],
            'stripeAccountEmail' => ['sometimes', 'nullable', 'string', 'max:160'],
            'stripeMode' => ['sometimes', 'string', 'in:sandbox,live'],
            'paypalEnabled' => ['sometimes', 'boolean'],
            'paypalAccountEmail' => ['sometimes', 'nullable', 'string', 'max:160'],
            'paypalMode' => ['sometimes', 'string', 'in:sandbox,live'],
            'bookingAutoApprove' => ['sometimes', 'boolean'],
            'maintenanceMode' => ['sometimes', 'boolean'],
            'announcement' => ['sometimes', 'string', 'max:300'],
            'seoTitle' => ['sometimes', 'string', 'max:160'],
            'seoDescription' => ['sometimes', 'string', 'max:320'],
            'socialTwitter' => ['sometimes', 'string', 'max:120'],
            'socialInstagram' => ['sometimes', 'string', 'max:120'],
            'heroBadge' => ['sometimes', 'string', 'max:120'],
            'heroTitle' => ['sometimes', 'string', 'max:160'],
            'heroSubtitle' => ['sometimes', 'string', 'max:400'],
            'heroPrimaryCta' => ['sometimes', 'string', 'max:40'],
            'heroSecondaryCta' => ['sometimes', 'string', 'max:40'],
            'heroImage' => ['sometimes', 'string', 'max:400'],
            'homeFeaturedTitle' => ['sometimes', 'string', 'max:120'],
            'homeFeaturedSubtitle' => ['sometimes', 'string', 'max:60'],
            'homeFeaturedLinkLabel' => ['sometimes', 'string', 'max:40'],
            'homeDestinationsBody' => ['sometimes', 'string', 'max:300'],
            'homeDestinationsLinkLabel' => ['sometimes', 'string', 'max:40'],
            'homeDestinationsTitle' => ['sometimes', 'string', 'max:120'],
            'homeDestinationsSubtitle' => ['sometimes', 'string', 'max:60'],
            'homeWeekendTitle' => ['sometimes', 'string', 'max:120'],
            'homeWeekendSubtitle' => ['sometimes', 'string', 'max:60'],
            'homeHowTitle' => ['sometimes', 'string', 'max:120'],
            'homeHowSubtitle' => ['sometimes', 'string', 'max:60'],
            'howStep1Title' => ['sometimes', 'string', 'max:80'],
            'howStep1Body' => ['sometimes', 'string', 'max:300'],
            'howStep2Title' => ['sometimes', 'string', 'max:80'],
            'howStep2Body' => ['sometimes', 'string', 'max:300'],
            'howStep3Title' => ['sometimes', 'string', 'max:80'],
            'howStep3Body' => ['sometimes', 'string', 'max:300'],
            'homeTestimonialsTitle' => ['sometimes', 'string', 'max:120'],
            'homeTestimonialsSubtitle' => ['sometimes', 'string', 'max:60'],
            'hostCtaTitle' => ['sometimes', 'string', 'max:160'],
            'hostCtaBody' => ['sometimes', 'string', 'max:400'],
            'hostCtaButton' => ['sometimes', 'string', 'max:40'],
            'homeFaqTitle' => ['sometimes', 'string', 'max:120'],
            'homeFaqSubtitle' => ['sometimes', 'string', 'max:60'],
        ]);

        foreach ($data as $key => $value) {
            SiteSetting::put($key, $value);
        }

        return response()->json(['settings' => SiteSetting::all_()]);
    }
}
