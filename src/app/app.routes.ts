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
    title: 'CR Fashion Club — Handwoven Heritage & Living Objects',
    component: Home
  },
  {
    path: 'products',    
    title: 'Products — CR Fashion Club',
    component: Products
  },
  {
    path: 'products/:id',    
    title: 'Products — CR Fashion Club',
    component: ProductDetails
  },
  {
    path: 'about',    
    title: 'About — CR Fashion Club',
    component: About
  },
  {
    path: 'contact',    
    title: 'Contact — CR Fashion Club',
    component: Contact
  },
  {
    path: 'signin',    
    title: 'Signin — CR Fashion Club',
    component: Signin
  },
  {
    path: 'signup',    
    title: 'Signup — CR Fashion Club',
    component: Signin
  },
  {
    path: 'transaction-history',    
    title: 'Transaction History — CR Fashion Club',
    component: TransactionHistory
  },
  {
    path: 'profile',    
    title: 'Profile — CR Fashion Club',
    component: Profile
  },
  {
    path: 'adminlogin',    
    title: 'Admin Portal — CR Fashion Club',
    component: AdminPortalComponent   
  },
  {
    path: 'cart',
    title: 'Cart',
    component: Cart
  },
  {
    path: 'checkout',
    title: 'Checkout — CR Fashion Club',
    component: CheckoutSuccessComponent 
  },
  {
    path: 'admin',    
    title: 'Admin Portal — CR Fashion Club',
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
