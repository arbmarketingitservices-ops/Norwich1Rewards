class CatalogDomainError extends Error{code:string;constructor(message:string,code:string){super(message);this.code=code}}
const DomainError=CatalogDomainError;
export function assertCatalogReservable(status:string,stockQuantity:number){if(status!=="ACTIVE"||stockQuantity<1)throw new DomainError("This item is no longer available to reserve.","OUT_OF_STOCK")}
export function assertReservationOwner(customerId:string,actorCustomerId:string){if(customerId!==actorCustomerId)throw new DomainError("You cannot manage this reservation.","UNAUTHORIZED")}
export function assertReservationTransition(current:string,next:string){if(next==="READY"&&current!=="RESERVED"||next==="COLLECTED"&&current!=="READY")throw new DomainError("Invalid reservation transition.","INVALID_STATUS")}
