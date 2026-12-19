<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use Illuminate\Http\Request;

class IntegrationCatalogController extends Controller
{
    public static function buildCatalogPayload(): array
    {
        $categories = Category::orderBy('name')->get(['id', 'name'])
            ->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
            ])->values()->all();

        $baseUrl = rtrim(url('/'), '/');

        $products = Product::with([
            'category:id,name',
            'variants:id,product_id,name,price',
            'modifiers.options',
            'stocks:id,product_id,product_variant_id,warehouse_id,quantity',
        ])
            ->orderBy('name')
            ->get()
            ->map(function (Product $product) use ($baseUrl) {
                $totalStock = $product->unlimited_stock
                    ? 999999
                    : (int) $product->stocks->sum('quantity');

                $imageUrl = null;
                if (!empty($product->image)) {
                    $imageUrl = str_starts_with($product->image, 'http')
                        ? $product->image
                        : $baseUrl . (str_starts_with($product->image, '/') ? $product->image : '/storage/' . ltrim($product->image, '/'));
                }

                return [
                    'id' => $product->id,
                    'category_id' => $product->category_id,
                    'category_name' => $product->category?->name ?? 'Lainnya',
                    'name' => $product->name,
                    'description' => $product->description ?? '',
                    'selling_price' => (float) $product->selling_price,
                    'image_url' => $imageUrl,
                    'is_active' => (bool) $product->is_active,
                    'unlimited_stock' => (bool) $product->unlimited_stock,
                    'has_variants' => (bool) $product->has_variants,
                    'stock' => $totalStock,
                    'variants' => $product->variants->map(function ($v) use ($product) {
                        $vStock = $product->unlimited_stock
                            ? 999999
                            : (int) $product->stocks->where('product_variant_id', $v->id)->sum('quantity');
                        return [
                            'id' => $v->id,
                            'name' => $v->name,
                            'price' => (float) $v->price,
                            'stock' => $vStock,
                        ];
                    })->values()->all(),
                    'modifiers' => $product->modifiers->map(function ($m) {
                        return [
                            'id' => $m->id,
                            'name' => $m->name,
                            'is_required' => (bool) ($m->is_required ?? false),
                            'is_multiple' => (bool) ($m->is_multiple ?? true),
                            'options' => $m->options->map(fn ($o) => [
                                'id' => $o->id,
                                'name' => $o->name,
                                'price' => (float) $o->price,
                            ])->values()->all(),
                        ];
                    })->values()->all(),
                ];
            })->values()->all();

        return [
            'tenant_id' => tenant('id'),
            'store' => [
                'name' => Setting::get('store_name', tenant('name') ?? 'Toko'),
                'slogan' => Setting::get('qr_menu_slogan', ''),
                'theme_color' => Setting::get('qr_menu_theme_color', '#0059D9'),
            ],
            'categories' => $categories,
            'products' => $products,
            'generated_at' => now()->toIso8601String(),
        ];
    }

    public function catalog(Request $request)
    {
        $expectedSecret = (string) Setting::get('kedaimenu_sync_secret', '');
        $providedSecret = (string) $request->header('X-BuildyPOS-Secret', '');

        if ($expectedSecret === '' || $providedSecret === '' || !hash_equals($expectedSecret, $providedSecret)) {
            return response()->json([
                'message' => 'Unauthorized: invalid X-BuildyPOS-Secret.',
            ], 401);
        }

        return response()->json(self::buildCatalogPayload());
    }
}
