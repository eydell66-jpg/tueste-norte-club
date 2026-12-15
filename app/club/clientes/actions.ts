'use server';

import { getDb } from '@/db';
import { clientes } from '@/db/schema';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';



export async function registrarCliente(formData: FormData) {
  const nombre = formData.get('nombre')?.toString().trim();
  const email = formData.get('email')?.toString().trim();
  const planId = Number(formData.get('planId'));

  if (!nombre || !email || ![1, 2].includes(planId)) {
    throw new Error('Los datos del formulario no son válidos.');
  }
  const db = await getDb();
  await db.insert(clientes).values({
    nombre,
    email,
    planId,
  });

  revalidatePath('/club/clientes');
  redirect('/club/clientes');
}