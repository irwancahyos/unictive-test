import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  host: { class: 'flex flex-1 flex-col bg-canvas' },
  templateUrl: './not-found-page.html',
})
export class NotFoundPage {}
