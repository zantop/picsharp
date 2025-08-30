'use client';

import { useState } from 'react';

export default function Home() {
  const [files, setFiles] = useState([]);
  const [operation, setOperation] = useState('convert-to-png');
  const [scale, setScale] = useState(2);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [packInZip, setPackInZip] = useState(true);

  const handleFileChange = (e) => {
    setFiles([...e.target.files]);
    setSuccessMessage('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (files.length === 0) {
      setError('Please select at least one file.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccessMessage('');

    const formData = new FormData();
    files.forEach(file => {
        formData.append('files', file);
    });
    formData.append('operation', operation);
    formData.append('scale', scale);
    formData.append('packInZip', packInZip);

    try {
      const response = await fetch('/api/process-image', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Something went wrong');
      }

      if (packInZip) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'processed_images.zip';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        setSuccessMessage(`${files.length} images processed and download started!`);
      } else {
        const processedFiles = await response.json();
        processedFiles.forEach(file => {
          const byteCharacters = atob(file.data);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: `image/${file.format}` });

          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = file.fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.URL.revokeObjectURL(url);
        });
        setSuccessMessage(`${files.length} images processed and downloaded individually!`);
      }
      
      setFiles([]);
      e.target.reset();

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-50">
      <div className="w-full max-w-xl p-8 space-y-6 bg-white rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-center text-gray-800">图片批量处理工具</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="file-upload" className="block text-sm font-medium text-gray-700">
              上传图片 (可多选)
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
              <div className="space-y-1 text-center">
                <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                  <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="flex text-sm text-gray-600">
                  <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                    <span>上传文件</span>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="image/jpeg,image/png,image/webp" multiple />
                  </label>
                  <p className="pl-1">或拖拽文件到这里</p>
                </div>
                <p className="text-xs text-gray-500">支持 JPG, PNG, WEBP</p>
              </div>
            </div>
             {files.length > 0 && (
              <div className="mt-2 text-sm text-gray-500">
                已选择 {files.length} 个文件:
                <ul className="list-disc list-inside">
                  {Array.from(files).map(file => (
                    <li key={file.name}>{file.name}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">操作</label>
            <select onChange={(e) => setOperation(e.target.value)} value={operation} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
              <option value="convert-to-png">转换为 PNG</option>
              <option value="compress">高质量优化</option>
              <option value="resize">放大图片</option>
            </select>
          </div>

          {operation === 'resize' && (
            <div>
              <label htmlFor="scale" className="block text-sm font-medium text-gray-700">
                放大倍数 ({scale}x)
              </label>
              <input
                id="scale"
                type="number"
                step="0.1"
                min="1"
                value={scale}
                onChange={(e) => setScale(e.target.value)}
                className="mt-1 block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
          )}

          <div className="flex items-center">
            <input
              id="pack-in-zip"
              name="pack-in-zip"
              type="checkbox"
              checked={packInZip}
              onChange={(e) => setPackInZip(e.target.checked)}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
            <label htmlFor="pack-in-zip" className="ml-2 block text-sm text-gray-900">
              打包成 ZIP 下载
            </label>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading || files.length === 0}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isLoading ? `处理中... (${files.length}个文件)` : '开始处理'}
            </button>
          </div>
        </form>

        {error && <p className="mt-4 text-sm text-red-600 text-center">{error}</p>}
        {successMessage && <p className="mt-4 text-sm text-green-600 text-center">{successMessage}</p>}
        
      </div>
    </main>
  );
}
