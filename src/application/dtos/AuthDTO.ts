export interface LoginInputDTO {
  readonly email: string;
  readonly password: string;
}

export interface RegisterInputDTO {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
}

export interface CreateVendorInputDTO {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
}
