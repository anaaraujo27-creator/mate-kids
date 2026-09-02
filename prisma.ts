// Este arquivo cria UMA ÚNICA instância do Prisma Client e a exporta
// para ser reutilizada em todo o backend. Isso evita abrir várias
// conexões desnecessárias com o banco de dados (boa prática).

import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
