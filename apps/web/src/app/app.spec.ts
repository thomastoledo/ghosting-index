import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { ApiClient } from './api-client';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: ApiClient,
          useValue: {
            getSession: async () => {
              throw new Error('unauthenticated');
            },
            logout: async () => undefined,
          },
        },
      ],
    }).compileComponents();
  });

  it('should render shell brand', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand')?.textContent).toContain('Ghosting Index');
  });
});
