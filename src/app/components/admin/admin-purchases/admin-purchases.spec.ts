import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminPurchases } from './admin-purchases';

describe('AdminPurchases', () => {
  let component: AdminPurchases;
  let fixture: ComponentFixture<AdminPurchases>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminPurchases],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPurchases);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
