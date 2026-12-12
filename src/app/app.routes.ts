import { Routes } from '@angular/router';
import { LoginPage } from './features/auth/login-page';
import { authGuard } from './features/auth/auth.guard';
import { HomePage } from './features/products/home-page';
import { ProductDetailPage } from './features/products/product-detail-page';
import { AllProductsPage } from './features/products/all-products-page';
import { CartPage } from './features/cart/cart-page';
import { NotFoundPage } from './shared/pages/not-found-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginPage },
  { path: 'home', component: HomePage, canActivate: [authGuard] },
  { path: 'product', component: AllProductsPage, canActivate: [authGuard] },
  { path: 'products/:id', component: ProductDetailPage, canActivate: [authGuard] },
  { path: 'cart', component: CartPage, canActivate: [authGuard] },
  { path: '**', component: NotFoundPage },
];
