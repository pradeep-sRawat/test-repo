import { HttpClient, HttpRequestConfig } from '../../utils/HttpClient';

export class MockHttpClient extends HttpClient {
  private mockResponses = new Map<string, any>();
  private callHistory: HttpRequestConfig[] = [];

  setMockResponse(url: string, response: any): void {
    this.mockResponses.set(url, response);
  }

  async request(config: HttpRequestConfig): Promise<any> {
    this.callHistory.push({ ...config });
    
    const mockResponse = this.mockResponses.get(config.url);
    if (mockResponse !== undefined) {
      if (mockResponse instanceof Error) {
        throw mockResponse;
      }
      return mockResponse;
    }
    
    return {
      success: true,
      data: {},
    };
  }

  getCallHistory(): HttpRequestConfig[] {
    return [...this.callHistory];
  }

  clearHistory(): void {
    this.callHistory = [];
  }

  clearMocks(): void {
    this.mockResponses.clear();
    this.callHistory = [];
  }
}