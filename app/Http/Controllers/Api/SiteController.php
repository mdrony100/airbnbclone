<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Faq;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;

/** Everything the public homepage renders: copy, destinations, FAQs and testimonials. */
class SiteController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'settings' => SiteSetting::all_(),
            'destinations' => Destination::presented(),
            'faqs' => Faq::where('status', 'published')->orderBy('sort')->get()
                ->map(fn (Faq $f) => Presenter::faq($f))->values()->all(),
            'testimonials' => Testimonial::where('status', 'published')->orderBy('sort')->get()
                ->map(fn (Testimonial $t) => Presenter::testimonial($t))->values()->all(),
        ]);
    }
}
