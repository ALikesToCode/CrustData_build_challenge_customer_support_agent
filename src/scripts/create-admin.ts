import { createClient } from '@supabase/supabase-js';
import { hash } from 'bcryptjs';

const email = 'admin@example.com';
const password = 'admin123'; // Change this to your desired password

async function createAdminUser() {
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    // Hash the password
    const hashedPassword = await hash(password, 10);

    // Insert the admin user
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          email,
          password: hashedPassword,
          is_admin: true,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Error creating admin user:', error);
      return;
    }

    console.log('Admin user created successfully:', data);
  } catch (error) {
    console.error('Error:', error);
  }
}

createAdminUser(); 