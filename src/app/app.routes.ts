import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { About } from './components/about/about';
import { Products } from './components/products/products';
import { Contact } from './components/contact/contact';
import { AdminPortalComponent } from './components/admin-portal.component';
import { Adminlayout } from './components/admin/adminlayout/adminlayout';
import { Adminproduct } from './components/admin/adminproduct/adminproduct';
import { Admininventory } from './components/admin/admininventory/admininventory';



export const routes: Routes = [
    {
    path: '',
    title: 'Kaveri Loom & Living — Handwoven Heritage & Living Objects',
    component: Home
  },
  {
    path: 'products',    
    title: 'Products — Kaveri Loom & Living',
    component: Products
  },
  {
    path: 'about',    
    title: 'About — Kaveri Loom & Living',
    component: About
  },
  {
    path: 'contact',    
    title: 'Contact — Kaveri Loom & Living',
    component: Contact
  },
  {
    path: 'adminlogin',    
    title: 'Admin Portal — Kaveri Loom & Living',
    component: AdminPortalComponent   
  },
  {
    path: 'admin',    
    title: 'Admin Portal — Kaveri Loom & Living',
    component: Adminlayout,
    children: [
      { path: '', redirectTo: 'products', pathMatch: 'full' },
      { path: 'products', component: Adminproduct },
      { path: 'inventory', component: Admininventory },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
