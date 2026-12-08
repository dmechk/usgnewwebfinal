import { EmployeeOfTheYear } from '../types';
import { API_BASE_URL, getAuthToken, getUploadUrl, uploadApi } from './api';

const API_BASE = `${API_BASE_URL}/best-employee`;

const getHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const normalizeEmployee = (raw: any): EmployeeOfTheYear => {
  const imageUrl = raw?.imageUrl
    ? raw.imageUrl.startsWith('/uploads/')
      ? getUploadUrl(raw.imageUrl)
      : raw.imageUrl
    : '/src/assets/images/farmers_cooperative_1791989969904.jpg';

  return {
    id: String(raw?.id || raw?._id || ''),
    name: raw?.name || '',
    roleEn: raw?.roleEn || '',
    roleRw: raw?.roleRw || raw?.roleEn || '',
    roleFr: raw?.roleFr || raw?.roleEn || '',
    departmentEn: raw?.departmentEn || '',
    departmentRw: raw?.departmentRw || raw?.departmentEn || '',
    year: raw?.year || new Date().getFullYear().toString(),
    citationEn: raw?.citationEn || '',
    citationRw: raw?.citationRw || raw?.citationEn || '',
    citationFr: raw?.citationFr || raw?.citationEn || '',
    achievementMetric: raw?.achievementMetric || '',
    imageUrl,
    active: raw?.active ?? true,
  };
};

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return data?.message || data?.error?.message || fallback;
  } catch {
    return fallback;
  }
}

export const isMongoObjectId = (id?: string | null): boolean =>
  Boolean(id && /^[a-f\d]{24}$/i.test(id));

export const fetchBestEmployees = async (): Promise<EmployeeOfTheYear[]> => {
  const res = await fetch(API_BASE, { headers: getHeaders() });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to fetch best employees'));
  }
  const data = await res.json();
  return Array.isArray(data) ? data.map(normalizeEmployee) : [];
};

export const createBestEmployee = async (
  employee: Omit<EmployeeOfTheYear, 'id'> & { id?: string }
): Promise<EmployeeOfTheYear> => {
  const { id: _ignoredId, ...body } = employee as any;
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to create awardee'));
  }
  return normalizeEmployee(await res.json());
};

export const updateBestEmployee = async (
  id: string,
  employee: Partial<EmployeeOfTheYear>
): Promise<EmployeeOfTheYear> => {
  const { id: _ignoredId, ...body } = employee as any;
  const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to update awardee'));
  }
  return normalizeEmployee(await res.json());
};

export const deleteBestEmployee = async (id: string): Promise<void> => {
  const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to delete awardee'));
  }
};

export const restoreDefaultBestEmployee = async (): Promise<EmployeeOfTheYear> => {
  const res = await fetch(`${API_BASE}/restore-default`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to restore default awardee'));
  }
  return normalizeEmployee(await res.json());
};

const compressImageForJsonFallback = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.onerror = () => reject(new Error('Failed to decode image'));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

export const uploadBestEmployeePhoto = async (file: File): Promise<string> => {
  try {
    const uploaded = await uploadApi.uploadFile(file);
    if (uploaded?.fileUrl) {
      return getUploadUrl(uploaded.fileUrl);
    }
  } catch {
    // Fall back to compact compressed Data URL if backend upload is unreachable
  }
  return compressImageForJsonFallback(file);
};
