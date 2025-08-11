import express from 'express';
import lenderRoutes from './routes/lenderRoutes';
import screenRoutes from './routes/screenRoutes';

const app = express();
app.use(express.json());
app.use('/', lenderRoutes);
app.use('/', screenRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`LenderService running on port ${PORT}`);
});
