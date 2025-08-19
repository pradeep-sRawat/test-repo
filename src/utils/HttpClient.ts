import { injectable } from 'inversify';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { LenderServiceError } from '../types';

export interface HttpRequestConfig {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: any;
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
}

@injectable()
export class HttpClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      timeout: 30000,
      headers: {
        'User-Agent': 'LenderService/1.0',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.request.use(
      (config) => {
        console.log(`[HTTP] ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log(`[HTTP] ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        const status = error.response?.status || 500;
        const message = error.response?.data?.message || error.message;
        console.error(`[HTTP] ${status} ${error.config?.url} - ${message}`);
        
        throw new LenderServiceError(
          `HTTP request failed: ${message}`,
          status
        );
      }
    );
  }

  async request(config: HttpRequestConfig): Promise<any> {
    const axiosConfig: AxiosRequestConfig = {
      method: config.method,
      url: config.url,
      data: config.data,
      headers: this.processHeaders(config.headers),
      timeout: config.timeout,
    };

    try {
      const response = await this.client.request(axiosConfig);
      return response.data;
    } catch (error) {
      if (config.retries && config.retries > 0) {
        console.log(`[HTTP] Retrying request to ${config.url}, attempts left: ${config.retries}`);
        return this.request({ ...config, retries: config.retries - 1 });
      }
      throw error;
    }
  }

  private processHeaders(headers?: Record<string, string>): Record<string, string> {
    if (!headers) return {};
    
    const processedHeaders: Record<string, string> = {};
    
    for (const [key, value] of Object.entries(headers)) {
      processedHeaders[key] = this.interpolateEnvironmentVariables(value);
    }
    
    return processedHeaders;
  }

  private interpolateEnvironmentVariables(value: string): string {
    return value.replace(/\$\{(\w+)\}/g, (match, envVar) => {
      const envValue = process.env[envVar];
      if (!envValue) {
        console.warn(`Environment variable ${envVar} is not set`);
        return match;
      }
      return envValue;
    });
  }
}