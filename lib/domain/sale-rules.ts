export class SaleDomainError extends Error{code:string;constructor(message:string,code:string){super(message);this.code=code}}
const DomainError=SaleDomainError;
export function assertSaleOpen(status:string){if(!["OPEN","OFFERED"].includes(status))throw new DomainError("This sale request is no longer open for offers.","SALE_CLOSED")}
export function assertSaleOwner(actorCustomerId:string|undefined,customerId:string){if(!actorCustomerId||actorCustomerId!==customerId)throw new DomainError("You cannot manage this sale request.","UNAUTHORIZED")}
export function assertCanInspect(status:string,acceptedMerchantId:string|null,merchantId:string){if(status!=="ACCEPTED"||acceptedMerchantId!==merchantId)throw new DomainError("Only the accepted merchant can inspect this device.","UNAUTHORIZED")}
export function assertCanRevise(status:string,acceptedMerchantId:string|null,merchantId:string){if(status!=="INSPECTION"||acceptedMerchantId!==merchantId)throw new DomainError("A revised offer requires an active inspection.","INVALID_STATUS")}
export function assertCanRespondRevision(status:string,customerId:string,actorCustomerId:string|undefined){assertSaleOwner(actorCustomerId,customerId);if(status!=="REVISED")throw new DomainError("There is no revised offer awaiting a decision.","INVALID_STATUS")}
