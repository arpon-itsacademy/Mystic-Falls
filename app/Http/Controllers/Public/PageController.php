<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Services\CmsContentService;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function __construct(
        private readonly CmsContentService $cmsContentService
    ) {
    }

    public function home(): Response
    {
        return $this->renderSystemPage('home');
    }

    public function venue(): Response
    {
        return $this->renderSystemPage('venue');
    }

    public function packages(): Response
    {
        return $this->renderSystemPage('packages');
    }

    public function gallery(): Response
    {
        return $this->renderSystemPage('gallery');
    }

    public function faq(): Response
    {
        return $this->renderSystemPage('faq');
    }

    public function contact(): Response
    {
        return $this->renderSystemPage('contact');
    }

    public function show(string $slug): Response
    {
        $page = Page::query()
            ->where('slug', $slug)
            ->where('status', Page::STATUS_PUBLISHED)
            ->firstOrFail();

        return Inertia::render('Public/CmsPage', [
            ...$this->cmsContentService->buildPageProps($page),
            'isPreview' => false,
        ]);
    }

    private function renderSystemPage(string $systemKey): Response
    {
        $page = Page::query()
            ->where('system_key', $systemKey)
            ->where('status', Page::STATUS_PUBLISHED)
            ->first();

        if (! $page) {
            CmsContentService::seedDefaultPages();
            $page = Page::query()->where('system_key', $systemKey)->firstOrFail();
        }

        return Inertia::render('Public/CmsPage', [
            ...$this->cmsContentService->buildPageProps($page),
            'isPreview' => false,
        ]);
    }
}
