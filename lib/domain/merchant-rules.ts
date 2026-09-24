export function canManageMerchant(role:string|undefined){return role==="OWNER"||role==="MANAGER";}
export function canManageTeam(role:string|undefined){return role==="OWNER";}
export function canWorkWithLeads(role:string|undefined){return role==="OWNER"||role==="MANAGER"||role==="STAFF";}
