import { NgModule } from '@angular/core';
import { MatDatepickerIntl, MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';

// textos del calendario en español, el lector de pantalla los usa en los botones
const calendarioEnEspanol = () =>
  Object.assign(new MatDatepickerIntl(), {
    calendarLabel: 'Calendario',
    openCalendarLabel: 'Abrir calendario',
    closeCalendarLabel: 'Cerrar calendario',
    prevMonthLabel: 'Mes anterior',
    nextMonthLabel: 'Mes siguiente',
    prevYearLabel: 'Año anterior',
    nextYearLabel: 'Año siguiente',
    prevMultiYearLabel: 'Años anteriores',
    nextMultiYearLabel: 'Años siguientes',
    switchToMonthViewLabel: 'Elegir fecha',
    switchToMultiYearViewLabel: 'Elegir mes y año',
    startDateLabel: 'Fecha desde',
    endDateLabel: 'Fecha hasta',
  });

@NgModule({
  exports: [MatDatepickerModule],
  providers: [
    provideNativeDateAdapter(),
    { provide: MAT_DATE_LOCALE, useValue: 'es-CL' },
    { provide: MatDatepickerIntl, useFactory: calendarioEnEspanol },
  ],
})
export class CalendarioModule {}
