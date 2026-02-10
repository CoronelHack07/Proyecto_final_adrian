# Proyecto Final Adrian - Sistema de Tickets

Este es un sistema simple de gestión de tickets internos. Permite a los usuarios registrarse, crear tickets de soporte y ver el estado de sus solicitudes. Los administradores pueden gestionar los tickets y responder a los comentarios.

## Despliegue con Docker

Para poner el proyecto en marcha, utiliza el siguiente comando. Este comando descargará la imagen necesaria y ejecutará el contenedor con la configuración correcta para la persistencia de datos y el mapeo de puertos:

```bash
docker run -d --name tickets_app -p 3000:3000 -v %cd%\data_sistema_ticket:/app/data ramirog07/ti_sistema_tickets:latest
```

Una vez ejecutado, abre tu navegador y ve a: [http://localhost:3000](http://localhost:3000)

## Uso

Una vez que la aplicación esté corriendo, verás la pantalla de inicio de sesión.

### Credenciales por Defecto

El sistema incluye usuarios predeterminados para pruebas:

*   **Administrador (AdminRoot)**:
    *   Email: `admin@test.com`
    *   Contraseña: `admin123`
    *   Rol: `soporte` (Acceso total a tickets)

*   **Usuario (User01)**:
    *   Email: `user@test.com`
    *   Contraseña: `user123`
    *   Rol: `usuario` (Solo ve sus propios tickets)

También puedes registrar nuevos usuarios desde la página de registro (`/register`).

## Estructura del Proyecto

*   `app.js`: Archivo principal del servidor Express.
*   `db.js`: Configuración de la base de datos SQLite y creación de tablas.
*   `routes/`: Rutas de la API para autenticación y tickets.
*   `views/`: Archivos HTML para el frontend.
*   `public/`: Archivos estáticos (CSS, JS del frontend).
*   `data_sistema_ticket/`: Almacena las bases de datos SQLite persistentes.

## Consideraciones de Seguridad y Roadmap

Este proyecto ha sido desarrollado con fines educativos y de demostración. Aunque implementa buenas prácticas como el hashing de contraseñas (bcrypt) y consultas parametrizadas para prevenir inyección SQL, existen áreas de mejora identificadas para un entorno de producción real:

*   **Gestión de Secretos**: Actualmente, las claves secretas (como `SESSION_SECRET`) están hardcodeadas en el código para facilitar la revisión. En producción, estas deben ser gestionadas estrictamente mediante variables de entorno.
*   **Protección CSRF**: Implementar tokens anti-CSRF para proteger los formularios contra ataques de falsificación de solicitudes.
*   **Seguridad en Cookies**: Configurar las cookies de sesión con atributos `Secure` y `HttpOnly` (requiere HTTPS), y `SameSite` estricto.
*   **Validación Estricta**: Reforzar la validación de entrada en el servidor para todos los campos de usuario, sanitizando inputs para prevenir XSS almacenado.

