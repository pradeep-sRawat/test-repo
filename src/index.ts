import express from 'express';
import lenderRoutes from './routes/lenderRoutes';

const app = express();
app.use(express.json());
app.use('/', lenderRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`LenderService running on port ${PORT}`);
});
