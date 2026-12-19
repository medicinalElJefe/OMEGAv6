import {createContext} from 'react';
export const AdviceContext=createContext<((matches:string[])=>void)|null>(null);
