import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CookieService } from 'ngx-cookie-service';
import { NgxPermissionsService } from 'ngx-permissions';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-auth-callback',
  template: `
    <div style="text-align:center; margin-top:100px">
      <p>Logging in via SSO...</p>
    </div>
  `
})
export class AuthCallbackComponent implements OnInit {

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private cookieService: CookieService,
    private permissionsService: NgxPermissionsService
  ) { }

  ngOnInit(): void {

    // ADTW sends: ?token=XXX&username=user@email.com
    const token = this.route.snapshot.queryParams['token'];
    const username = this.route.snapshot.queryParams['username'];

    if (!token) {
      this.router.navigate(['/login']);
      return;
    }

    // Call YOUR backend to verify

    this.http.post<any>(`${environment.apiUrl}/Auth/Callback`, {
      token: token,
      username: username
    }).subscribe({
      next: (res) => {

        if (res.status === 'SUCCESS') {

          let userdetails = res.data;

          let privillage = userdetails.privillage;
          let accessToken: string = userdetails.accessToken;
          let refreshToken = userdetails.refreshToken;

          // Remove Bearer
          accessToken = accessToken.replace('Bearer ', '');

          // Store complete user object
          sessionStorage.setItem('privillage', privillage);
          sessionStorage.setItem('user', JSON.stringify(userdetails));

          // Remove sensitive data from stored object (same as LoginComponent)
          userdetails.privillage = null;
          userdetails.accessToken = null;
          userdetails.refreshToken = null;

          // Cookies
          this.cookieService.set('privillage', privillage, 1);
          this.cookieService.set('user', JSON.stringify(userdetails), 1);
          this.cookieService.set('token', accessToken, 1);
          this.cookieService.set('refreshToken', refreshToken, 1);
          this.cookieService.set('accesstype', 'OFFICER', 1);

          // Session Storage
          sessionStorage.setItem('privillage', privillage);
          sessionStorage.setItem('user', JSON.stringify(userdetails));
          sessionStorage.setItem('token', accessToken);
          sessionStorage.setItem('refreshToken', refreshToken);
          sessionStorage.setItem('accesstype', 'OFFICER');

          // Load Permissions
          this.permissionsService.loadPermissions(privillage);

          // Navigate
          this.router.navigate(['/']);

        } else {

          this.router.navigate(['/auth/login'], {
            queryParams: {
              error: res.message
            }
          });

        }

      },

      error: () => {
        this.router.navigate(['/auth/login']);
      }
    });
  }
}
