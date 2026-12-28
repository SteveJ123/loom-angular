import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { About } from './components/about/about';
import { Products } from './components/products/products';
import { Contact } from './components/contact/contact';
import { AdminPortalComponent } from './components/admin-portal.component';
import { Adminlayout } from './components/admin/adminlayout/adminlayout';
import { Adminproduct } from './components/admin/adminproduct/adminproduct' ;
import { Admininventory } from './components/admin/admininventory/admininventory';
import { ProductDetails } from './components/product-details/product-details';
import { Cart } from './components/cart/cart';
import { Signin } from './components/signin/signin';
import { CheckoutSuccessComponent } from './components/checkout/checkout-success';
import { TransactionHistory } from './components/transaction-history/transaction-history';
import { Profile } from './components/profile/profile';
import { AdminOrders } from './components/admin/admin-orders/admin-orders';



export const routes: Routes = [
    {
    path: '',
    title: 'CVR Fashion Club — Handwoven Heritage & Living Objects',
    component: Home
  },
  {
    path: 'products',    
    title: 'Products — CVR Fashion Club',
    component: Products
  },
  {
    path: 'products/:id',    
    title: 'Products — CVR Fashion Club',
    component: ProductDetails
  },
  {
    path: 'about',    
    title: 'About — CVR Fashion Club',
    component: About
  },
  {
    path: 'contact',    
    title: 'Contact — CVR Fashion Club',
    component: Contact
  },
  {
    path: 'signin',    
    title: 'Signin — CVR Fashion Club',
    component: Signin
  },
  {
    path: 'signup',    
    title: 'Signup — CVR Fashion Club',
    component: Signin
  },
  {
    path: 'transaction-history',    
    title: 'Transaction History — CVR Fashion Club',
    component: TransactionHistory
  },
  {
    path: 'profile',    
    title: 'Profile — CVR Fashion Club',
    component: Profile
  },
  {
    path: 'adminlogin',    
    title: 'Admin Portal — CVR Fashion Club',
    component: AdminPortalComponent   
  },
  {
    path: 'cart',
    title: 'Cart',
    component: Cart
  },
  {
    path: 'checkout',
    title: 'Checkout — CVR Fashion Club',
    component: CheckoutSuccessComponent 
  },
  {
    path: 'admin',    
    title: 'Admin Portal — CVR Fashion Club',
    component: Adminlayout,
    children: [
      { path: '', redirectTo: 'products', pathMatch: 'full' },
      { path: 'products', component: Adminproduct },
      { path: 'inventory', component: Admininventory },
      { path: 'orders', component: AdminOrders },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
