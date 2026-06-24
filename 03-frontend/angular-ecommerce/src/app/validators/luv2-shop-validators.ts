import { AbstractControl, FormControl, ValidationErrors } from '@angular/forms';

export class Luv2ShopValidators {
  
  // whitespace validator: checks if the control value only contains whitespace
  static notOnlyWhitespace(control: FormControl): ValidationErrors | null {
    
    // check if the string only contains whitespace
    if (control.value != null && control.value.trim().length === 0) {
      // invalid, return error object
      return { 'notOnlyWhitespace': true };
    }
    
    else {
      // valid, return null 
    return null;
    }
  }
}
