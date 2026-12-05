<?php

use App\Http\Controllers\Admin\AppearanceController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BookingController as AdminBookingController;
use App\Http\Controllers\Admin\CalendarSlotController;
use App\Http\Controllers\Admin\CateringController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\DecorationPackageController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\PageController as AdminPageController;
use App\Http\Controllers\Admin\PricingRuleController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\SetupController;
use App\Http\Controllers\Admin\SmsConfigurationController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\DeployHookController;
use App\Http\Controllers\MediaServeController;
use App\Http\Controllers\Public\BookingController as PublicBookingController;
use App\Http\Controllers\Public\PageController as PublicPageController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Public Website (Phase 4)
Route::get('/', [PublicPageController::class, 'home'])->name('home');
Route::get('/venue', [PublicPageController::class, 'venue'])->name('public.venue');
Route::get('/packages', [PublicPageController::class, 'packages'])->name('public.packages');
Route::get('/gallery', [PublicPageController::class, 'gallery'])->name('public.gallery');
Route::get('/faq', [PublicPageController::class, 'faq'])->name('public.faq');
Route::get('/contact', [PublicPageController::class, 'contact'])->name('public.contact');
Route::get('/p/{slug}', [PublicPageController::class, 'show'])->name('public.cms.page');
Route::get('/media/file/{mediaItem}', [MediaServeController::class, 'show'])->name('media.serve');
Route::post('/_deploy/run', DeployHookController::class)->name('deploy.hook');

// Public Availability & Guest Booking (Phase 3)
Route::get('/availability', [PublicBookingController::class, 'index'])->name('public.availability');
Route::get('/api/availability', [PublicBookingController::class, 'calendarData'])->name('public.availability.data');
Route::post('/api/quote', [PublicBookingController::class, 'quote'])->name('public.quote');
Route::post('/api/bookings', [PublicBookingController::class, 'store'])
    ->middleware('throttle:20,1')
    ->name('public.bookings.store');
Route::get('/booking/{reference}', [PublicBookingController::class, 'confirmation'])->name('public.booking.confirmation');

Route::prefix('admin')->name('admin.')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::get('/setup', [SetupController::class, 'create'])->name('setup');
        Route::post('/setup', [SetupController::class, 'store'])->name('setup.store');
        Route::get('/login', [AuthController::class, 'create'])->name('login');
        Route::post('/login', [AuthController::class, 'store'])->name('login.store');
    });

    Route::middleware(['auth', 'active.admin'])->group(function () {
        Route::post('/logout', [AuthController::class, 'destroy'])->name('logout');
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        // Bookings & Manual Payments (Phase 3)
        Route::get('/bookings', [AdminBookingController::class, 'index'])->name('bookings.index');
        Route::post('/bookings/manual', [AdminBookingController::class, 'storeManual'])->name('bookings.manual.store');
        Route::get('/bookings/{booking}', [AdminBookingController::class, 'show'])->name('bookings.show');
        Route::post('/bookings/{booking}/confirm', [AdminBookingController::class, 'confirm'])->name('bookings.confirm');
        Route::post('/bookings/{booking}/decline', [AdminBookingController::class, 'decline'])->name('bookings.decline');
        Route::post('/bookings/{booking}/cancel', [AdminBookingController::class, 'cancel'])->name('bookings.cancel');
        Route::patch('/bookings/{booking}/notes', [AdminBookingController::class, 'updateNotes'])->name('bookings.notes');
        Route::post('/bookings/{booking}/payments', [AdminBookingController::class, 'storePayment'])->name('bookings.payments.store');

        // Calendar & Slots (Phase 2)
        Route::get('/calendar-slots', [CalendarSlotController::class, 'index'])->name('slots.index');
        Route::post('/calendar-slots/templates', [CalendarSlotController::class, 'storeTemplate'])->name('slots.templates.store');
        Route::put('/calendar-slots/templates/{slotTemplate}', [CalendarSlotController::class, 'updateTemplate'])->name('slots.templates.update');
        Route::delete('/calendar-slots/templates/{slotTemplate}', [CalendarSlotController::class, 'destroyTemplate'])->name('slots.templates.destroy');
        Route::post('/calendar-slots/bulk-preview', [CalendarSlotController::class, 'previewBulkGenerate'])->name('slots.bulk.preview');
        Route::post('/calendar-slots/bulk-apply', [CalendarSlotController::class, 'applyBulkGenerate'])->name('slots.bulk.apply');
        Route::post('/calendar-slots/custom', [CalendarSlotController::class, 'storeCustomSlot'])->name('slots.custom.store');
        Route::put('/calendar-slots/{venueSlot}', [CalendarSlotController::class, 'updateSlot'])->name('slots.update');
        Route::patch('/calendar-slots/{venueSlot}/status', [CalendarSlotController::class, 'changeSlotStatus'])->name('slots.status');
        Route::delete('/calendar-slots/{venueSlot}', [CalendarSlotController::class, 'destroySlot'])->name('slots.destroy');
        Route::post('/calendar-slots/block-date', [CalendarSlotController::class, 'blockDate'])->name('slots.block-date');
        Route::delete('/calendar-slots/block-date/{blockedDate}', [CalendarSlotController::class, 'unblockDate'])->name('slots.unblock-date');

        // Pricing Rules (Phase 2)
        Route::get('/pricing-rules', [PricingRuleController::class, 'index'])->name('pricing.index');
        Route::post('/pricing-rules', [PricingRuleController::class, 'store'])->name('pricing.store');
        Route::put('/pricing-rules/{pricingRule}', [PricingRuleController::class, 'update'])->name('pricing.update');
        Route::delete('/pricing-rules/{pricingRule}', [PricingRuleController::class, 'destroy'])->name('pricing.destroy');

        // Decoration Packages (Phase 3)
        Route::get('/decoration-packages', [DecorationPackageController::class, 'index'])->name('decoration.index');
        Route::post('/decoration-packages', [DecorationPackageController::class, 'store'])->name('decoration.store');
        Route::put('/decoration-packages/{decorationPackage}', [DecorationPackageController::class, 'update'])->name('decoration.update');
        Route::patch('/decoration-packages/{decorationPackage}/toggle', [DecorationPackageController::class, 'toggleStatus'])->name('decoration.toggle');
        Route::delete('/decoration-packages/{decorationPackage}', [DecorationPackageController::class, 'destroy'])->name('decoration.destroy');

        // Catering Menus, Items, Categories & Extras (Phase 3)
        Route::get('/catering-menus', [CateringController::class, 'index'])->name('catering.index');
        Route::post('/catering-menus/categories', [CateringController::class, 'storeCategory'])->name('catering.categories.store');
        Route::put('/catering-menus/categories/{cateringCategory}', [CateringController::class, 'updateCategory'])->name('catering.categories.update');
        Route::delete('/catering-menus/categories/{cateringCategory}', [CateringController::class, 'destroyCategory'])->name('catering.categories.destroy');
        Route::post('/catering-menus/items', [CateringController::class, 'storeItem'])->name('catering.items.store');
        Route::put('/catering-menus/items/{cateringItem}', [CateringController::class, 'updateItem'])->name('catering.items.update');
        Route::delete('/catering-menus/items/{cateringItem}', [CateringController::class, 'destroyItem'])->name('catering.items.destroy');
        Route::post('/catering-menus/menus', [CateringController::class, 'storeMenu'])->name('catering.menus.store');
        Route::put('/catering-menus/menus/{cateringMenu}', [CateringController::class, 'updateMenu'])->name('catering.menus.update');
        Route::delete('/catering-menus/menus/{cateringMenu}', [CateringController::class, 'destroyMenu'])->name('catering.menus.destroy');
        Route::post('/catering-menus/extras', [CateringController::class, 'storeExtra'])->name('catering.extras.store');
        Route::delete('/catering-menus/extras/{bookingExtra}', [CateringController::class, 'destroyExtra'])->name('catering.extras.destroy');

        // Media & Gallery Albums (Phase 4)
        Route::get('/media', [MediaController::class, 'index'])->name('media.index');
        Route::post('/media', [MediaController::class, 'store'])->name('media.store');
        Route::put('/media/{mediaItem}', [MediaController::class, 'update'])->name('media.update');
        Route::delete('/media/{mediaItem}', [MediaController::class, 'destroy'])->name('media.destroy');
        Route::post('/media/albums', [MediaController::class, 'storeAlbum'])->name('media.albums.store');
        Route::post('/media/albums/{galleryAlbum}/items', [MediaController::class, 'attachAlbumItem'])->name('media.albums.attach');
        Route::delete('/media/albums/items/{galleryAlbumItem}', [MediaController::class, 'detachAlbumItem'])->name('media.albums.detach');
        Route::delete('/media/albums/{galleryAlbum}', [MediaController::class, 'destroyAlbum'])->name('media.albums.destroy');

        // CMS Pages & Sections (Phase 4)
        Route::get('/pages', [AdminPageController::class, 'index'])->name('pages.index');
        Route::post('/pages', [AdminPageController::class, 'store'])->name('pages.store');
        Route::get('/pages/{page}/edit', [AdminPageController::class, 'edit'])->name('pages.edit');
        Route::put('/pages/{page}', [AdminPageController::class, 'update'])->name('pages.update');
        Route::delete('/pages/{page}', [AdminPageController::class, 'destroy'])->name('pages.destroy');
        Route::get('/pages/{page}/preview', [AdminPageController::class, 'preview'])->name('pages.preview');
        Route::post('/pages/{page}/sections', [AdminPageController::class, 'storeSection'])->name('pages.sections.store');
        Route::put('/pages/sections/{pageSection}', [AdminPageController::class, 'updateSection'])->name('pages.sections.update');
        Route::post('/pages/sections/{pageSection}/move', [AdminPageController::class, 'moveSection'])->name('pages.sections.move');
        Route::delete('/pages/sections/{pageSection}', [AdminPageController::class, 'destroySection'])->name('pages.sections.destroy');

        // Appearance (Phase 4)
        Route::get('/appearance', [AppearanceController::class, 'edit'])->name('appearance.edit');
        Route::put('/appearance', [AppearanceController::class, 'update'])->name('appearance.update');

        // Administrator-only routes
        Route::middleware('role:administrator')->group(function () {
            Route::get('/sms-configuration', [SmsConfigurationController::class, 'edit'])->name('sms.edit');
            Route::put('/sms-configuration', [SmsConfigurationController::class, 'update'])->name('sms.update');
            Route::post('/sms-configuration/test', [SmsConfigurationController::class, 'sendTest'])->name('sms.test');
            Route::resource('users', UserController::class)->except(['show']);
            Route::get('/settings', [SettingController::class, 'edit'])->name('settings.edit');
            Route::put('/settings', [SettingController::class, 'update'])->name('settings.update');
        });
    });
});
