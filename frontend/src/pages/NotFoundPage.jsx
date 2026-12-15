import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
    <h1 className="text-5xl font-bold text-brand">404</h1>
    <p className="text-neutral-500">This page does not exist.</p>
    <Link to="/login" className="btn-primary">Go to login</Link>
  </div>
);

export default NotFoundPage;
