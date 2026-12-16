import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Adminproduct } from './adminproduct';

describe('Adminproduct', () => {
  let component: Adminproduct;
  let fixture: ComponentFixture<Adminproduct>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Adminproduct],
    }).compileComponents();

    fixture = TestBed.createComponent(Adminproduct);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
