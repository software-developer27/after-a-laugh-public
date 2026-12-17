export declare function count(request: Request, env: Record<string, unknown>): Promise<Response>;
declare const worker: { fetch(request: Request, env: Record<string, unknown>): Promise<Response> };
export default worker;
